---
name: Pager
description: Ink, paper, and lime for finding, posting, and verifying local bounties.
colors:
  ink-canvas: "#0B0D10"
  ink-surface: "#12161B"
  ink-inset: "#1A2027"
  ink-line: "#303740"
  ink-control: "#697581"
  ink-text: "#EDF1F4"
  ink-muted: "#AAB4BF"
  paper-canvas: "#F6F4EE"
  paper-surface: "#FFFFFF"
  paper-inset: "#ECE9DF"
  paper-line: "#D8D5CB"
  paper-control: "#72786A"
  paper-text: "#181D18"
  paper-muted: "#485046"
  lime: "#C8F545"
  lime-hover: "#D8FA70"
  olive: "#3B530D"
  ink-open: "#243019"
  paper-open: "#E6F2C9"
  coral: "#FF6B57"
  ink-alert: "#351C1C"
  paper-alert: "#FCE8E1"
  paper-alert-text: "#8D2F23"
  aqua: "#4FD1C5"
  ink-info: "#153032"
  paper-info: "#DFF4EF"
  paper-info-text: "#125F59"
  mint: "#96D3AE"
  ink-paid: "#172E24"
  paper-paid: "#E2F1E6"
  paper-paid-text: "#24523A"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Arial, sans-serif"
    fontSize: "2.5rem"
    fontWeight: "750"
    lineHeight: "1.08"
    letterSpacing: "-0.032em"
  heading:
    fontFamily: "Bricolage Grotesque, Arial, sans-serif"
    fontSize: "2rem"
    fontWeight: "700"
    lineHeight: "1.15"
    letterSpacing: "-0.024em"
  title:
    fontFamily: "Bricolage Grotesque, Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: "700"
    lineHeight: "1.25"
  body:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: "400"
    lineHeight: "1.5"
  label:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: "600"
    lineHeight: "1.4"
  mono:
    fontFamily: "Geist Mono, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: "500"
    lineHeight: "1.45"
rounded:
  field: "6px"
  control: "10px"
  panel: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
  3xl: "48px"
  4xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.ink-canvas}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.ink-surface}"
    textColor: "{colors.ink-text}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
    height: "44px"
  field:
    backgroundColor: "{colors.ink-inset}"
    textColor: "{colors.ink-text}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "12px"
    height: "48px"
  bounty-row:
    backgroundColor: "{colors.ink-surface}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.panel}"
    padding: "16px"
  chip-pending:
    backgroundColor: "{colors.ink-info}"
    textColor: "{colors.aqua}"
    typography: "{typography.label}"
    rounded: "{rounded.field}"
    padding: "4px 8px"
  nav-active:
    backgroundColor: "{colors.ink-open}"
    textColor: "{colors.lime}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "44px"
  dialog:
    backgroundColor: "{colors.ink-surface}"
    textColor: "{colors.ink-text}"
    rounded: "{rounded.panel}"
    padding: "24px"
    width: "min(100%, 45rem)"
---

# Design system for Pager

## Overview

Pager should feel precise enough for testnet payments and easy to read outdoors. Use deep ink, warm paper, clear hairlines, and electric lime where someone is about to act. Let task descriptions, maps, and proof photos carry the visual detail.

Readers scan from task to reward, time, status, and next action. Desktop uses its extra width for navigation, review, and relevant context. On a phone, the reading order becomes a single column and each action stays within reach.

Phase 0 defines the target and exposes the tokens. The screen rollout applies them. Existing classes remain available during that migration.

## Color and contrast

Use dark ink as the target default theme. Keep an explicit light option for use in daylight. Preserve stored theme choices and use the same information hierarchy in both themes.

Use lime as a fill with ink labels in either theme. Use deep olive for text links, focus rings, and key numbers on paper. Aqua identifies an information or pending state, coral identifies expired, failed, or destructive states, and green identifies paid or completed states. A text label and a distinct icon identify the outcome on every status chip. Neutral outcomes include refunded and not selected.

The following ratios use WCAG relative luminance at opaque token values. Each entry gives the foreground and the allowed backgrounds for that role.

| Text role | Dark pair and ratio | Light pair and ratio |
| --- | --- | --- |
| Body and heading | `ink-text` on `ink-canvas` (17.13:1), `ink-surface` (15.99:1), `ink-inset` (14.45:1) | `paper-text` on `paper-canvas` (15.55:1), `paper-surface` (17.10:1), `paper-inset` (14.08:1) |
| Secondary, placeholder, disabled | `ink-muted` on `ink-canvas` (9.26:1), `ink-surface` (8.64:1), `ink-inset` (7.81:1) | `paper-muted` on `paper-canvas` (7.60:1), `paper-surface` (8.36:1), `paper-inset` (6.88:1) |
| Links and key numbers | `lime` on `ink-canvas` (15.38:1), `ink-surface` (14.36:1), `ink-inset` (12.97:1) | `olive` on `paper-canvas` (7.86:1), `paper-surface` (8.65:1), `paper-inset` (7.12:1) |
| Primary button and hover | `ink-canvas` on `lime` (15.38:1), `lime-hover` (16.52:1) | `ink-canvas` on `lime` (15.38:1), `lime-hover` (16.52:1) |
| Open or selected | `lime` on `ink-open` (10.98:1) | `olive` on `paper-open` (7.37:1) |
| Pending and information | `aqua` on `ink-info` (7.50:1), `ink-canvas` (10.43:1), `ink-surface` (9.74:1) | `paper-info-text` on `paper-info` (6.53:1), `paper-canvas` (6.80:1), `paper-surface` (7.48:1) |
| Expired, failed, destructive | `coral` on `ink-alert` (5.62:1), `ink-canvas` (6.94:1), `ink-surface` (6.48:1) | `paper-alert-text` on `paper-alert` (6.93:1), `paper-canvas` (7.45:1), `paper-surface` (8.19:1) |
| Paid and completed | `mint` on `ink-paid` (8.42:1), `ink-canvas` (11.33:1), `ink-surface` (10.57:1) | `paper-paid-text` on `paper-paid` (7.66:1), `paper-canvas` (8.15:1), `paper-surface` (8.96:1) |
| Refunded or not selected | `ink-muted` on `ink-inset` (7.81:1) | `paper-muted` on `paper-inset` (6.88:1) |

Hairlines use `ink-line` and `paper-line`. Use `ink-control` or `paper-control` for a field boundary where its outline is the identifying feature. Use a 2 px lime or olive focus outline with a 2 px offset. Give text its own opaque backing near photos, maps, or overlays. Recheck contrast when changing the background, state, or opacity.

## Typography

| Tailwind family | Font | Use |
| --- | --- | --- |
| `font-display` | Bricolage Grotesque | Headings, the landing headline, and large non-monetary totals |
| `font-body` | Instrument Sans | Prose, field entries, controls, and labels |
| `font-mono` | Geist Mono | Testnet rewards, countdowns, addresses, and transaction hashes. Use tabular numerals. |

Load Latin subsets with `next/font/google` and swap. Bricolage Grotesque and Instrument Sans fall back to Arial and then generic sans-serif. Geist Mono falls back to Consolas and then generic monospace. Use at least 14 px for supporting text, labels, and chips. Use 16 px for body and form inputs. Wrap long usernames and hashes and preserve exact values.

## Layout

Use a 4 px spacing base with 16 px mobile and 24 to 48 px desktop gutters. Use small, consistent corners of 6 px for fields and chips, 10 px for controls, and 16 px for panels. Separate related rows with spacing and hairlines. Keep one surface layer per region. Reserve the single shadow for dialogs or floating controls that cover content.

| Breakpoint | Layout |
| --- | --- |
| Below 640 px | Single column, full-width cards, 16 px gutters, fixed bottom tabs, and modal bottom sheets. |
| 640 to 1023 px | Single column, larger gutters, bottom tabs, and bottom sheets. |
| 1024 to 1279 px | Fixed 240 px left rail, no bottom tabs, with compact desktop gutters. Use a flexible feed and context panel. |
| 1280 to 1535 px | Center a content region up to 1280 px wide in the space beside the rail. Let the feed grow toward 720 px and its context panel toward 340 px. |
| 1536 px and wider | Keep readable column widths and give remaining space to the outer gutters. |

Keep the PAGER wordmark, the existing four-route order and active state, a posting entry, and the wallet and account control in the desktop rail. Place account controls at its bottom. Keep the mobile wallet control visible and reserve safe-area space for the bottom tabs and floating post action. If the original wordmark conflicts with the palette, use a separate recolored asset and keep the original files.

On the dashboard, use the right panel for the three steps of posting, submitting proof, and approving it, a testnet-funds notice, and the existing posting action. The panel uses static content and the app's existing handler. On touch widths the feed stays the main reading path.

On desktop, show a full-height map beside its results, search results in two columns, and profile details beside activity. Keep a full-width map with a bottom sheet and single-column search and profile layouts below 1024 px. Use a split hero, three process steps, and a wide footer on desktop. Stack the landing content on mobile.

## Components

- **Bounty cards and review rows.** Group reward, time remaining or end state, status, and next action before secondary details. Use real place and proof content. Closed outcomes have distinct labels.
- **Buttons and tabs.** Give the main action a lime fill and secondary actions an outlined or text treatment. Interactive targets are at least 44 by 44 px. Preview pressing, disabled, pending, and focus states in both themes.
- **Forms.** Use persistent visible labels, at least 48 px field height, and nearby help and errors. The deadline and its end time belong together.
- **Dialogs.** Use a named dialog with a visible close control where a dismissal action exists. Give the body internal scrolling and actions a sticky footer. Use a bottom sheet that respects touch safe areas below 1024 px. Center desktop dialogs up to 720 px wide. Put Create Bounty fields in the left column and map and photo in the right. Keep approval compact, with the payout split above its actions. Test with an open software keyboard.
- **Status chips.** Combine a 14 px label with a consistent icon. Use a clock for pending or expired, a check for paid, and an outcome-specific icon for refunded or rejected. Keep transaction progress separate from terminal outcomes.
- **Motion.** Use 120 ms for control feedback and up to 200 ms for dialog entry. Under reduced motion keep visible states and remove movement. A confirmed payment, an awaiting signature, and an unsynced record get different text.

## Redesign rollout

| Order | Screen | Files | Acceptance |
| --- | --- | --- | --- |
| 1 | Global shell | `src/app/layout.tsx`, `src/app/globals.css`, `src/components/MenuBar.tsx`, `src/components/ConnectWallet.tsx`, `src/components/FloatingActionButton.tsx` | Switch from tabs to a fixed rail at 1024 px. Check the wallet control and posting entry. |
| 2 | Dashboard | `src/app/dashboard/page.tsx`, `src/components/BountyFeed.tsx`, `src/components/feed/BountyCard.tsx`, `src/components/feed/MediaViewer.tsx`, `src/components/feed/MapPreview.tsx` | Keep the feed readable beside the static help panel. Verify reward, time, status and action. |
| 3 | Submission cards and approval dialog | `src/components/feed/SubmissionCard.tsx` | Review proof and payout at a glance. Keep the approval dialog compact. |
| 4 | Create Bounty modal | `src/components/BountyModal.tsx`, `src/components/ui/GlassModal.tsx`, `src/components/ui/MapPicker.tsx` | Check deadline options, location selection, and the fund action with the keyboard open. |
| 5 | Submit Proof modal | `src/components/modals/HunterSubmissionModal.tsx`, `src/components/ui/ImageUploader.tsx` | Check location, capture, preview, upload, and the action footer. |
| 6 | Map page | `src/app/map/page.tsx`, `src/components/BountyMap.tsx` | Use the map and existing results together across wide and touch layouts. |
| 7 | Search page | `src/app/search/page.tsx` | Check the labeled field, loading and empty states, and profile links. |
| 8 | Profile and bounty detail | `src/app/profile/page.tsx`, `src/app/profile/[username]/page.tsx`, `src/app/bounty/[id]/page.tsx` | Check identity, activity, and bounty resolution actions. |
| 9 | Account modals | `src/components/modals/CreateUsernameModal.tsx`, `src/components/modals/NotificationModal.tsx` | Check labels, scrollable body, and reachable controls. |
| 10 | Landing | `src/app/page.tsx`, `src/components/LandingBountyPreview.tsx`, `src/components/ui/glassmorphism-trust-hero.tsx` | Check the split hero and clearly labeled example tasks. |

In each screen review, use both themes at 390, 768, 1024, 1280, 1536, and 1920 px. Save captures at 390, 1280, and 1920 px under `.impeccable/screens/`. Preserve the behavior in [PRODUCT.md](PRODUCT.md#logic-lock-for-redesign-tasks).
