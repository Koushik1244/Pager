//src\app\api\bounty\create\route.ts

import { after, NextRequest, NextResponse } from "next/server";
import { classifyBounty } from "@/lib/ai";
import { aiConfigured } from "@/lib/ai-provider";
import { inferBountyCategory } from "@/lib/bounty-categories";
import { connectDB } from "@/lib/mongodb";
import Bounty from "@/models/Bounty";
import User from "@/models/User";
import { verifyWalletSignature, WalletSignatureError } from "@/lib/auth";
import { formatUnits } from "ethers";
import { ESCROW_V2_ADDRESS } from "@/lib/contracts";
import { verifyEscrowTransaction, EscrowTransactionVerificationError } from "@/lib/escrowVerification";

export async function POST(req: NextRequest) {
    try {
        await connectDB();

        const body = await req.json();
        const { walletAddress, description, reward, lat, lng, address, mediaUrl, onChainId, deadline } = body;

        if (!walletAddress || !reward || !deadline || !onChainId ||
            typeof description !== "string" || !description) {
            return NextResponse.json({ error: "Missing fields" }, { status: 400 });
        }

        const { escrowVersion = 1, maxWinners = 1 } = body;
        if (![1, 2].includes(escrowVersion) || !Number.isInteger(maxWinners) || maxWinners < 1 ||
            maxWinners > 5 || (escrowVersion === 1 && maxWinners !== 1)) {
            return NextResponse.json({ error: "Invalid escrow version or winner count" }, { status: 400 });
        }
        const target = escrowVersion === 2 ? `v2:${ESCROW_V2_ADDRESS}:${onChainId}` : onChainId;
        const actingAddress = verifyWalletSignature(body, "bounty/create", target);

        const deadlineDate = new Date(Number(deadline) * 1000);

        if (Number.isNaN(deadlineDate.getTime())) {
            return NextResponse.json({ error: "Invalid deadline" }, { status: 400 });
        }

        const user = await User.findOne({ walletAddress: { $regex: `^${actingAddress}$`, $options: "i" } });

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        const deployment = { escrowVersion, escrowAddress: escrowVersion === 2 ? ESCROW_V2_ADDRESS : undefined };
        if (escrowVersion === 2 && !ESCROW_V2_ADDRESS) {
            return NextResponse.json({ error: "Multi-winner escrow is not configured" }, { status: 503 });
        }
        const createTxHash = typeof body.txHash === "string" ? body.txHash.toLowerCase() : undefined;
        if (escrowVersion === 2 || createTxHash) {
            const created = await verifyEscrowTransaction({
                txHash: createTxHash, eventName: "BountyCreated", bountyId: onChainId,
                expectedSender: actingAddress, deployment,
            });
            const receiptReward = escrowVersion === 2 ? created.args.reward : created.args.amount;
            if (Number(created.args.deadline) !== Number(deadline) ||
                (escrowVersion === 2 && Number(created.args.maxWinners) !== maxWinners) ||
                Number(formatUnits(receiptReward, 6)) !== Number(reward)) {
                return NextResponse.json({ error: "Bounty terms do not match the confirmed deposit" }, { status: 400 });
            }
        }
        const category = inferBountyCategory(description);
        const record = {
            creator: user._id,
            username: user.username,
            description,
            category,
            reward,
            deadline: deadlineDate,
            location: { lat, lng, address },
            mediaUrl,
            onChainId,
            ...deployment,
            maxWinners,
            ...(createTxHash ? { createTxHash } : {}),
        };
        const bounty = createTxHash
            ? await Bounty.findOneAndUpdate({ createTxHash }, { $setOnInsert: record },
                { upsert: true, returnDocument: "after", runValidators: true })
            : await Bounty.create(record);

        if (bounty.description === description && category === "other" && aiConfigured("text")) {
            after(async () => {
                const refined = await classifyBounty(description);
                if (!refined || refined === category) return;

                try {
                    await Bounty.updateOne({ _id: bounty._id, category }, { $set: { category: refined } });
                } catch {
                    console.error("Could not save the refined bounty category", bounty.id);
                }
            });
        }

        return NextResponse.json({ success: true, bounty });
    } catch (error) {
        if (error instanceof WalletSignatureError || error instanceof EscrowTransactionVerificationError) {
            return NextResponse.json({ error: error.message }, { status: error.status });
        }
        console.error(error);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
