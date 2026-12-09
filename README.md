# Pager

Pager is a location-based bounty app on **Monad testnet**. A creator posts a question or task at a specific location and locks a testnet USDC reward. A hunter visits the location and submits a live photo for the creator to review. Visitors can browse without connecting a wallet.

For example, a creator can ask someone to check the opening hours posted at a market entrance. A hunter goes to the pin, photographs the sign, and submits it from the app.

**Pager uses testnet USDC for rewards and testnet MON for transaction fees.** Testnet tokens have no real-world monetary value.

[How it works](#how-it-works) · [Run locally](#run-locally) · [Architecture](#architecture) · [API reference](#api-reference) · [Testing](#testing) · [Roadmap](#roadmap)

## How it works

1. **Browse or connect.** The landing page has **Open dashboard** for browsing and **Connect wallet** for taking part. New wallet users choose a Pager username. It is stored in MongoDB alongside their wallet address.
2. **Post a bounty.** From the dashboard, choose **Post a bounty**, describe the task, set a reward and deadline, and pick a map location. An optional photo can provide context. The deadline defaults to 24 hours. The form also offers 1 hour, 6 hours, 3 days, and 7 days, with buffers on the shortest and longest choices for transaction timing.
3. **Lock the reward.** The creator authorizes the escrow contract to spend the specified testnet USDC amount, then confirms the bounty creation transaction. The app reads the on-chain bounty ID from the `BountyCreated` event and saves the bounty details through the API.
4. **Submit proof.** A different wallet opens the bounty and chooses **Submit proof**. The browser checks that the device is within 150 metres of the pin before opening the camera. The hunter takes a live photo, can add notes, and signs the submission. Pager stores the photo URL, capture coordinates, and timestamp with the record.
5. **Review submissions.** The dashboard shows submission counts or proof status badges. The creator opens the bounty detail page to review the photos and approve or reject a pending submission. Rejecting one proof keeps the reward in escrow and leaves the bounty available for another eligible submission.
6. **Pay or refund.** Approval pays the hunter 98% of the reward and the platform 2%, subject to rounding in the token's smallest unit. The app syncs the approved submission and rejects other pending submissions for that bounty. If the deadline passes while the bounty is still active, the creator can reclaim the reward with **Refund**.

| Bounty state | Meaning |
| --- | --- |
| **Open** | Eligible hunters can submit proof before the deadline. |
| **Expired** | The deadline has passed. If the escrow is still active, the creator can review existing proofs or refund the reward. New proof submissions are closed. |
| **Completed** | An approval has been synced to Pager. |
| **Refunded** | The creator reclaimed the reward and the refund has been synced. |

Submissions move from **Pending** to **Approved** or **Not selected**. An on-chain confirmation and a database update are separate steps. If an approval confirms and the database sync fails, **Retry sync** can use the verified approval transaction without sending another payment.

## Run locally

### Prerequisites

- Node.js 22 or 24, npm, and Git
- A MongoDB connection for profiles, bounties, and submissions
- A public Mapbox access token for maps and location picking
- Cloudinary credentials for photo uploads
- A Monad testnet RPC endpoint for receipt verification
- A browser wallet and testnet balances for testing wallet actions. Browsing uses the app's read endpoints.

### Install and configure

```sh
git clone https://github.com/Koushik1244/Pager.git
cd Pager
npm ci
```

Create `.env.local` in the repository root and replace the placeholders.

```dotenv
MONGODB_URI=<mongodb-connection-string>

CLOUDINARY_CLOUD_NAME=<cloudinary-cloud-name>
CLOUDINARY_API_KEY=<cloudinary-api-key>
CLOUDINARY_API_SECRET=<cloudinary-api-secret>

NEXT_PUBLIC_MAPBOX_TOKEN=<public-mapbox-access-token>
NEXT_PUBLIC_MONAD_RPC=<public-monad-testnet-rpc-url>
MONAD_RPC=<server-monad-testnet-rpc-url>
```

| Setting | Where it is used |
| --- | --- |
| `MONGODB_URI` | The Next.js server connects to MongoDB and reads or writes app records. |
| `CLOUDINARY_*` | The upload route authenticates to Cloudinary and returns a photo URL. |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | The browser loads Mapbox maps. |
| `NEXT_PUBLIC_MONAD_RPC` | The browser supplies an RPC URL when adding Monad testnet to the wallet. |
| `MONAD_RPC` | The server fetches approval and refund receipts before syncing database records. |

Set **both RPC variables**. The public one is included in the browser bundle, and the server reads `MONAD_RPC` separately. Keep database credentials, the Cloudinary API secret, and any private RPC credentials server-side. Leave `.env*` files out of commits. Browser wallet actions use the connected wallet, so the web app does not require a private key in its environment.

Start the development server and open `http://localhost:3000`.

```sh
npm run dev
```

On Windows PowerShell, use `npm.cmd` and `npx.cmd` if script execution policy blocks the PowerShell shims. For proof testing on a phone, use an HTTPS address the phone can reach and allow camera and location access. On the phone, `localhost` points back to the phone.

### Hosted AI

New bounties get a category from their description as soon as they are saved. This works without an API key or a model download. Older bounties without a category display **Other**.

Set these variables on the app server to use a hosted provider with an OpenAI-compatible Chat Completions endpoint. Choose model IDs available under your provider plan.

```dotenv
AI_BASE_URL=https://<provider-host>/v1
AI_API_KEY=<server-side-api-key>
AI_TEXT_MODEL=<model-id-for-json-mode>
AI_VISION_MODEL=<model-id-for-json-mode-and-image-input>
```

Use the HTTPS API base URL. Pager adds `/chat/completions`. Each model is optional and the API key belongs in server settings. The vision model must accept an inline JPEG in an `image_url` message part.

If the built-in rules find no match, Pager saves **Other**. With hosted text inference enabled, Pager sends up to 2,000 characters of the public bounty description after responding. A valid category appears in the feed and map on the next load. On a timeout, quota error, or invalid response, the bounty keeps **Other**.

### Recommendations and proof review

- **For You** uses signed wallet access to rank recent bounties by the categories a user submits to or likes. **Nearby** requests location on selection and looks within 25 km. **Recent** is public.
- Bounty and submission likes are signed and the counts are public.
- The create form offers built-in wording suggestions. Set the text model to enable optional signed review of the draft description.
- When a hunter opts into AI photo review, Pager sends a bounded photo rendition from its Cloudinary upload folder and the bounty description to the hosted provider. Older submissions and submissions without opt-in can be reviewed manually. The creator signs to see any saved match estimate and visual cues. Model observations can be wrong. Approval remains a separate wallet action.

### Multi-winner escrow on testnet

The app uses V1 for single-winner bounties. To enable two to five winners, configure `NEXT_PUBLIC_ESCROW_V2_ADDRESS` with a verified `PagerEscrowV2` testnet deployment using the app's configured testnet USDC and intended fee recipient. Set the address for the server and rebuild the frontend. Each approval pays one distinct hunter from the total deposit. After expiry, a creator can refund the amount reserved for unfilled slots.

## Architecture

| Layer | Implementation |
| --- | --- |
| Web UI | Next.js App Router, React, TypeScript, Tailwind CSS, and Lucide icons. Desktop app pages have a sidebar, and mobile app pages have bottom tabs. |
| Web APIs | Next.js route handlers serve app records, verify signed actions, handle uploads, and sync confirmed approvals and refunds. |
| Database | MongoDB and Mongoose store `User`, `Bounty`, and `Submission` records. A MongoDB bounty ID identifies the app record. Its `onChainId` identifies the escrow record. |
| Blockchain | ethers v6 connects the browser wallet and server to Monad testnet. `PagerEscrow.sol` locks and distributes testnet USDC. |
| Maps and photos | Mapbox displays bounty locations and powers the location picker. Cloudinary stores image uploads. |

The app targets chain ID **10143**. The contract defines deadline limits, creator-only resolution, payout, and refund rules. The web app reads the configured public contract addresses from its contract constants. [PagerEscrow.sol](contracts/PagerEscrow.sol) · [Contract addresses](src/lib/contracts.ts)

State-changing app actions such as posting, submitting proof, or syncing a payout use a wallet signature tied to the action, target, and timestamp. The approval and refund routes also check the corresponding escrow receipt and event before updating MongoDB. [Signature verification](src/lib/auth.ts) · [Receipt verification](src/lib/escrowVerification.ts)

### Pages

| Route | Purpose |
| --- | --- |
| `/` | Landing page, wallet entry, and live or example bounty previews |
| `/dashboard` | Bounty feed, submission badges, and bounty creation |
| `/bounty/[id]` | Bounty details, submitted proof, and creator review actions |
| `/map` | Map pins and a bounty list |
| `/search` | Find Pager users by username or wallet |
| `/profile` | View your activity and edit your username |
| `/profile/[username]` | Public profile, with lookup by username or wallet address |

The dashboard keeps bounty cards visible when some submission requests fail. It keeps the counts that loaded, hides badges with unavailable data, and offers a retry. [BountyFeed.tsx](src/components/BountyFeed.tsx)

## API reference

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/bounty/all` | List up to 50 recent bounties with their display status. |
| GET | `/api/bounty/[id]` | Read one bounty by its MongoDB ID. |
| POST | `/api/bounty/create` | Save a signed bounty record with its initial category using the ID and deadline obtained during creation. |
| POST | `/api/bounty/recommended` | List For You or Nearby bounties. |
| POST | `/api/bounty/like` | Toggle a signed bounty or submission like and return the current count. |
| POST | `/api/bounty/refund` | Verify the creator and refund receipt, then record the refund. |
| GET | `/api/submission/by-bounty/[bountyId]` | List submissions for a bounty. |
| POST | `/api/submission/create` | Save signed proof with a photo URL, coordinates, and a capture timestamp. |
| POST | `/api/submission/approve` | Verify an approval receipt, mark the selected proof approved, reject other pending proofs, and complete the bounty. |
| POST | `/api/submission/reject` | Record the creator's rejection of a pending proof. |
| POST | `/api/ai/verify-submission` | Read or retry a creator's private photo review. |
| POST | `/api/ai/bounty-quality` | Review a signed bounty draft for missing details. |
| POST | `/api/upload` | Upload an image using the multipart `file` field. |
| POST | `/api/user/connect` | Load or register a Pager profile for a wallet address. |
| POST | `/api/user/set-username` | Save a username after verifying the wallet signature. |
| GET | `/api/user/search?q=...` | Search usernames or match a wallet address. Add `exact=1` for an exact lookup. |

The handlers live in [src/app/api/](src/app/api).

## Testing

### App checks

```sh
npx tsc --noEmit --incremental false
npm run lint
npm run test:categories
node --test tests/*.test.mjs
npm run build
```

Start a successful production build with `npm run start`. The build uses the app's environment settings and fetches the configured Google Fonts.

### Local escrow tests

Hardhat loads `.env` separately from the Next.js `.env.local` file. The configuration reads `MONAD_RPC` and expects a valid `PRIVATE_KEY` for its named testnet network, even when the tests select the local network. Use a disposable development key with no real funds. [hardhat.config.js](hardhat.config.js)

```sh
npx hardhat test --network hardhat test/PagerEscrow.js test/PagerEscrowV2.js
```

The escrow tests deploy a mock ERC-20 and cover locking rewards, deadline limits, payout and fees, rejection, and refunds. They compile both contracts and run on an in-process chain. The V2 suite also checks payout to distinct hunters and refund of unfilled slots. The app already references a deployed testnet escrow, so local development does not require redeployment. [PagerEscrow.js](test/PagerEscrow.js)

### Manual testnet checks

1. Open the dashboard while signed out. Verify that browsing works, posting becomes available after wallet connection, and selecting **Submit proof** while signed out prompts you to connect.
2. Connect a test wallet, set a username if prompted, and post a bounty. Compare the deadline and reward on the dashboard and detail page.
3. Open the bounty with a second test wallet on a camera-capable device. Check that the proximity prompt and camera permissions behave as expected. Take and submit a photo, then confirm the hunter's status badge and the creator's review count.
4. Review the proof as the creator. Confirm the payout in the transaction receipt and check the approved and rejected states after reload. Check **Retry sync** if the receipt succeeded and the app offers it.
5. Use a separate expired, active bounty to test **Refund**. Check the receipt, returned testnet USDC, and **Refunded** status after reload.
6. Check landing, dashboard, and the dialogs on a phone and desktop in both themes. Include a bounty with no photo and a failed submission request.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| The wallet connects, but Pager cannot verify an approval or refund | Check that the app server has `MONAD_RPC` pointed at chain ID 10143. In a hosted environment, add it to the server's deployment settings. |
| The wallet confirmed an approval, but the bounty still shows open | Check the receipt and selected hunter first. If the approval succeeded and the dialog offers **Retry sync**, use that to update the database. |
| The camera will not open | Check HTTPS or localhost, camera and location permissions, and the distance to the pin. |
| Maps or photos fail to load | Check `NEXT_PUBLIC_MAPBOX_TOKEN` for maps and the Cloudinary settings for uploads. Restart the dev server after changing environment settings. |
| The dashboard shows a submission-loading message | The bounty cards loaded, but at least one submission request failed. Use **Retry** to reload the counts. |

## Roadmap

The roadmap records the implemented features and the remaining hosted, physical-device, and deployed-testnet checks. [Build roadmap](pager-roadmap%20.md)

For product decisions and interface conventions, see [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md).
