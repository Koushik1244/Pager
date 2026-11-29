# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Hunters** use a phone outdoors to find a task they can reach, check whether the reward and deadline suit them, and submit live photo proof from the location. They may be walking, using one hand, looking at the screen in sunlight, or on a weak connection.
- **Creators** post a local task, choose a location, reward, and deadline, and review the proof people submit. They need to know when the reward is locked, who was paid, and when they can reclaim an expired bounty.
- Visitors can browse before connecting a wallet. Posting and submitting proof require a connected wallet. Desktop gives creators and hunters a full workspace for posting, browsing, and reviewing.

## Product Purpose

Pager helps people get a specific task verified at a physical location. A creator posts the task and locks a reward in testnet USDC. A hunter goes to the location, captures a live photo, and submits it for the creator to review.

The core flow succeeds when both people can tell what happened, what comes next, and whether a wallet action is still pending. The app runs on Monad testnet. The USDC rewards have no real-world monetary value.

## Positioning

Pager ties the task, proof, and reward to the same location. It combines a pinned task, a browser location check, live-camera proof, and a single escrowed reward. The creator decides which proof to approve.

## Operating Context

1. **Post and fund.** The creator supplies a task description, reward, deadline, and map location. The wallet flow locks the reward in escrow.
2. **Find and submit.** The hunter uses the feed or map to find a bounty, goes to its location, passes the proximity check, captures a live photo, and submits it. The current capture flow checks a 150 m radius and requires location and camera access.
3. **Review and resolve.** The creator can approve one submission. The hunter receives 98% and the platform receives 2%. Other pending submissions are rejected when the approval is synced. Rejecting one submission leaves the bounty open. A creator can refund a bounty that is still active after its deadline.
4. **Confirm state.** A wallet prompt, a pending transaction, a confirmed transaction, and an app sync are distinct moments. The app must describe which moment it has reached, especially when the connection drops.

## Capabilities and Constraints

- The bounty statuses are `open`, `completed`, `expired`, and `refunded`. Submission statuses are `pending`, `approved`, and `rejected`. Display copy can explain these states in plain language while preserving their meaning.
- Every bounty decision surface must show the reward, time remaining or an explicit end state, current status, and the next available action. Use the existing deadline and status data. Show payment or refund success only when the app has the evidence for that specific action.
- Live camera capture and proximity checking are part of proof submission. The experience must handle denied permissions, lost connectivity, and interrupted wallet confirmation. A missing connection or unverifiable state needs a plain recovery step.
- The current create form offers deadlines from one hour through seven days, with transaction timing buffers at the boundaries. Keep the selected duration, timestamp conversion, and contract/API agreement intact.

### Logic lock for redesign tasks

Changes in the listed files are limited to `className` strings, markup structure, icons, images, user-facing copy, CSS, and the font setup. Preserve event bindings, validation, state transitions, permissions, routing, transaction amounts and order, signing, receipt verification, and API request shapes. The three `src/lib/` files have no presentational surface and stay untouched during a redesign.

| File | Behavior to preserve |
| --- | --- |
| `src/components/feed/SubmissionCard.tsx` | `approve`, `reject`, `ensureMonadTestnet`, `isMatchingApprovalReceipt`, `recoverApprovalHash`, `syncInactiveApproval`, `retryApprovalSync`, and `syncApproval`. Keep creator-only controls, receipt matching for escrow, bounty, and hunter, and database retry without a second payout. |
| `src/components/feed/BountyCard.tsx` | `refund` and its eligibility checks. Keep the creator, deadline, and status gates, the on-chain active check, the transaction confirmation, and the signed refund sync. |
| `src/components/BountyModal.tsx` | `createBounty` and the existing form handlers. Keep wallet switching, the network check, the lock-funds sequence, `BountyCreated` parsing, and the single deadline value sent to the contract and API. |
| `src/components/modals/HunterSubmissionModal.tsx` and `src/components/ui/ImageUploader.tsx` | Keep `verifyLocationBeforeCapture`, `submit`, and the live capture and upload flow. Preserve proximity and permission checks, captured proof data, signing, and submission behavior. |
| `src/lib/signAction.ts` | `signAction`. Preserve signer selection, signed message format, target ID, timestamp, and return fields. |
| `src/lib/escrowVerification.ts` | `verifyEscrowTransaction`. Preserve chain, transaction, receipt, sender, and event verification. |
| `src/lib/contracts.ts` | Preserve `ESCROW_ADDRESS`, `USDC_ADDRESS`, `ESCROW_ABI`, and `ERC20_ABI`. |

## Brand Commitments

- Keep the Pager name and the original PAGER wordmark files. Apply the ink-and-lime identity in dark mode and the warm paper palette in light mode. Use a separate recolored wordmark where the new palette requires it.
- Use Bricolage Grotesque for headings and large non-monetary figures, Instrument Sans for reading and controls, and Geist Mono with tabular numerals for testnet rewards, countdowns, addresses, and hashes.
- Use a calm, direct tone. Name the action, amount, and state. Explain testnet USDC where someone first acts on a reward. Keep the task location and real proof media central to the design.
- Treat phones as the primary field tool and desktop as a full workspace for posting, browsing, and reviewing. Use single-column layouts, bottom tabs, and bottom sheets on touch widths. Use a fixed sidebar and purposeful columns from 1024 px.

## Evidence on Hand

- [`pager-prd.md`](pager-prd.md) documents creator and hunter tasks. The feed, map, bounty detail, posting modal, and proof modal provide working UI references in `src/`.
- The repository includes the PAGER logo and [`public/pager-icon.png`](public/pager-icon.png). Sample bounties should be labeled as examples. Avoid claims about adoption, payout speed, or proof authenticity without evidence.

## Product Principles

- **Make the outcome visible.** Put reward, time, status, and next action together when someone chooses, submits to, or resolves a bounty.
- **Design for the walk.** Prioritize quick scanning, one-handed use, and readable controls on a phone in daylight.
- **Earn trust at every confirmation.** Explain what is being signed and distinguish confirmed payment from delayed app sync.
- **Preserve progress on a weak connection.** Keep useful information visible during loading and make retry actions specific.

## Accessibility & Inclusion

Use at least 4.5:1 contrast for text in both themes. Provide tap targets of at least 44 × 44 px, clear labels, visible keyboard focus, and accessible headings and status messages. Explain camera and location permissions at the point of use. Respect reduced-motion preferences and keep the active action reachable when the keyboard or phone safe area constrains the screen.

## Assumptions

- For redesign priority, treat the hunter using a phone outdoors as the primary audience. Creator review and desktop use still need complete paths. This priority is inferred from the brief and product flows.
- Treat most visitors as unfamiliar with Pager's escrow steps even if they already use a wallet. This is an assumption for interface copy.
- The brief and repository establish a testnet web app. A native app, a mainnet launch, and additional wallet integrations are outside this design direction.

## Redesign rollout

| Order | Screen |
| --- | --- |
| 1 | Global shell |
| 2 | Dashboard |
| 3 | Submission cards and approval dialog |
| 4 | Create Bounty modal |
| 5 | Submit Proof modal |
| 6 | Map page |
| 7 | Search page |
| 8 | Profile and bounty detail |
| 9 | Account modals |
| 10 | Landing |

The roadmap in [DESIGN.md](DESIGN.md#redesign-rollout) lists files and acceptance checks. Review each screen in both themes at 390, 768, 1024, 1280, 1536, and 1920 px.
