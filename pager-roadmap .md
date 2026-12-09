# Pager — Build Roadmap

Order: Core loop → Landing page & UX → AI features → UI polish

---
## CURRENT STATE (overrides anything below that conflicts) - updated Dec 9, 2026
- Working folder: E:\Projects\Pager-hardening (origin github.com/Koushik1244/Pager). Never edit E:\Projects\V5.
- Current escrow: 0xa8c9D1d2CB862f3C91E3C4cBbA7B8DE0fd5Bf8E9. The address 0x2FA0964EdE9779B93ce111b275e7F492C263FfCe is OLD and abandoned. Do not redeploy and do not change ESCROW_ADDRESS in src/lib/contracts.ts unless a task explicitly says so.
- Server env requires MONAD_RPC (not only NEXT_PUBLIC_MONAD_RPC). Never commit .env*.
- Phase 1 is complete and was tested on localhost against the current escrow: create with the deadline select, submit with live camera + GPS, approve (98/2 payout verified), reject (bounty stays open), refund after expiry, and the approve/refund guards against "Inactive". Section 1.5 is resolved: the on-chain approve worked and the DB sync failed because MONAD_RPC was missing; bounty 4 was reconciled with scripts/reconcile-approval.js (local tool, kept untracked).
- Done since this roadmap was written: wallet-based profile links and exact user lookup, one-click camera with toasts, deadline selector, approval recovery with validated tx hashes, closed-bounty note, submissions badge on cards, MediaViewer empty-src fix, feed resilience, mobile tab bar, and a full UI redesign on task/ui-v2 (docs: PRODUCT.md, DESIGN.md, .impeccable/design.json). Verify merge state with git branch --merged main.
- Phase 3.1 adds categories to new bounties, with optional local Ollama refinement. Phase 3.2 recommendations are next.
- The AI branch implements the four roadmap phases in code. Multi-winner escrow is opt-in and was exercised on a disposable local chain.
- Vercel deployment, a fresh refund against the deployed Monad testnet contract, and camera/GPS QA on a physical phone are release checks outside the local verification run. Mainnet deployment is outside the testnet product scope.
- Pager stays on testnet. The creator explicitly approves every payout. AI features provide advice for the creator to review.

## PHASE 1 — CORE FEATURE HARDENING

Goal: the money/escrow loop and basic app flow are bulletproof before anything else is built on top.

### 1.1 Smart contract fixes (contracts/PagerEscrow.sol)
- [x] Add `deadline` field to the `Bounty` struct (uint256, unix timestamp)
- [x] Add `refundExpired(uint256 bountyId)` — creator can reclaim funds if deadline passed and bounty still active
- [x] Add a reject path — creator can mark a bounty inactive without releasing funds — DONE: reject() added, does not touch bounty.active, bounty stays open
- [x] Add events: BountyCreated, BountyApproved, BountyRefunded, SubmissionRejected — all four added and emitted
- [x] Deploy the single-winner contract to Monad testnet. The active address is listed under Current state.
- [x] Update src/lib/contracts.ts with new ESCROW_ADDRESS and updated ESCROW_ABI — done, reject() correctly placed in ESCROW_ABI (not ERC20_ABI — this was a real bug caught and fixed)

PHASE 1.1 IS FULLY COMPLETE.

### 1.2 API route consistency
- [x] Confirm the frontend sends an on-chain approval before syncing through the API.
- [x] Add src/app/api/bounty/refund/route.ts — DB-side counterpart when refundExpired() is called on-chain
- [x] Add network-check guard to SubmissionCard.tsx's approve() — verifies chainId after switching
- [x] Fix /api/submission/approve to bulk-update ALL other pending submissions on the same bountyId to "rejected" when one is approved — DONE, uses Submission.updateMany()
- [x] Add "not selected" UI state in SubmissionCard.tsx so hunters who didn't win know their submission was passed over
- [x] Wallet connect bug — RESOLVED, but differently than originally scoped: root cause was NOT a missing multi-provider picker. Real causes were (a) Phantom extension actively intercepting window.ethereum even when MetaMask showed as connected — fixed by fully disabling Phantom extension, and (b) MetaMask's own active-account selector reverting to an old account after an extension restart — fixed by manually reselecting the correct account in MetaMask. A wallet-picker UI was still added to ConnectWallet.tsx as defensive code but was NOT the actual fix.
- [x] Added reject button to SubmissionCard.tsx, wired to on-chain reject() + new /api/submission/reject route

### 1.3 Data model additions
- [x] Bounty model: add deadline (Date), expand status enum to open | completed | expired | refunded — deadline is now persisted from the creation payload
- [x] Submission model: expand status enum to pending | approved | rejected

### 1.4 Core flow testing checklist
- [x] Create bounty end to end on Monad testnet, confirm USDC actually locks
- [x] Submit proof as a different wallet
- [x] Approve and confirm USDC actually arrives in hunter's wallet minus 2% fee
- [x] Verify rejection and refunds with local escrow contracts. The signed V2 API refunded unused slots after a payout.
- [ ] Repeat refund verification against the deployed Monad testnet contract.
- [x] Add local PagerEscrow regression coverage for create, approve, reject, and refund paths — `test/PagerEscrow.js` (6 passing)
- [x] Test wrong-network handling on both create and approve flows

### 1.5 Approval recovery
- [x] Supply the server-side Monad RPC so a confirmed approval can sync its receipt. Earlier bounty 4 was reconciled.
- [x] Show confirmed transaction details and let the creator retry synchronization when the server cannot record a confirmation.

### 1.6 Multi-winner escrow
- [x] Add an opt-in V2 contract for two to five winners with one reward per hunter and proof-bound receipts.
- [x] Verify the creation receipt, record winner progress, and refund unused reward slots after expiry.
- [x] Test token and fee configuration, deadline bounds, duplicate winners, creator-only actions, and partial refunds on a disposable chain.
- [ ] Provision and verify a V2 deployment on Monad testnet before setting its address on a hosted instance. Keep mainnet release separately gated.

---

## PHASE 2 — LANDING PAGE & UX FLOW

Goal: someone who has never seen the app can land on it, understand what it is, connect a wallet, and use it without confusion.

### 2.1 Landing page
- [x] Show an overview, a dashboard action, the three-step guide, bounty previews, and the testnet disclaimer.

### 2.2 Onboarding flow
- [x] Prompt a first-time wallet user for a username and give them a way to cancel.
- [x] Provide clear empty states and wallet/network feedback.

### 2.3 Core UX flows
- [x] Give the feed and map loading, empty, error, and retry states.
- [x] Validate the description, reward, and pin inline before starting wallet transactions.
- [x] Provide a keyboard-accessible coordinate entry and a way to retry saving a confirmed bounty.
- [x] Guide hunters through location verification, camera capture, and signed proof.
- [x] Show approval progress, confirmation, and retry details.
- [x] Verify mobile and desktop layouts in Chromium.

### 2.4 Navigation and structure
- [x] Provide navigation to the dashboard, map, search, and profile, plus creation from the dashboard.
- [x] Show wallet state and allow switching theme from the landing and app headers.

---

## PHASE 3 — AI FEATURES

Goal: layer in intelligence on a stable core. Build in this order — each step unlocks the next.

### 3.1 Foundation: bounty categorization
- [x] Add a server-side Ollama client in `src/lib/ai.ts` for optional, key-free local inference.
- [x] Store one category per bounty (food | event | safety | lost-found | price-check | nightlife | other).
- [x] Assign an initial category in `/api/bounty/create`. When the rules find no match, let the configured Ollama model refine it after the response.
- [x] Display categories in the bounty feed, map list, and map pin popups. Older records display Other.

### 3.2 Recommendation feed
- [x] Derive private category counters from saved submissions and active likes. Include interactions from older records.
- [x] Add signed For You ranking with category interests and recency, Nearby within 25 km with location permission, and Recent.

### 3.3 Proof review
- [x] Use an optional local Ollama vision model to compare a supported Pager photo with its bounty description.
- [x] Save an advisory match estimate and visible observations after submission and make the review available through the signed creator-only endpoint.

### 3.4 Suspicious image signals
- [x] Surface possible screen interfaces, editing overlays, and repeated regions in the creator's private review. Keep payout decisions with the creator.

### 3.5 Bounty quality check
- [x] Offer wording suggestions in the bounty form and an optional signed Ollama review before starting a wallet transaction.

### 3.6 Likes
- [x] Persist signed bounty and submission likes, show counts, and use active likes in the recommendation feed.

---

## PHASE 4 — UI POLISH

- [x] Use toasts and inline feedback for wallet, form, and network actions.
- [x] Show loading skeletons for the feed, map, and profiles.
- [x] Use consistent empty states, text hierarchy, spacing, focus rings, and status colors across the app.
- [x] Use native modal focus handling and reduced-motion-aware transitions. Verify phone-sized and desktop layouts in Chromium, including browser-emulated camera and GPS.
- [ ] Repeat camera, GPS, and wallet QA on a physical phone.
- [ ] Verify a hosted Vercel preview with its own testnet environment.

---

## Sequencing notes

- Phase 1 must be solid before Phase 3 — AI features write to models/routes that need to be stable first
- Phase 2 and Phase 1 can overlap — UX polish on existing pages doesn't block contract work
- Within Phase 3, always do 3.1 first — everything else depends on or benefits from category data existing
- Phase 4 should genuinely be last — polishing UI that's about to change wastes rework
