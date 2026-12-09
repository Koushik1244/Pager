import { isObjectIdOrHexString } from "mongoose";
import { NextResponse } from "next/server";
import { aiConfigured } from "@/lib/ai-provider";
import { verifyWalletSignature, WalletSignatureError } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { reviewStoredProof } from "@/lib/submission-review";
import Bounty from "@/models/Bounty";
import Submission from "@/models/Submission";
import User from "@/models/User";

export const maxDuration = 60;

export function GET() {
    return NextResponse.json({ enabled: aiConfigured("vision") }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const id = body?.submissionId;
        if (typeof id !== "string" || !isObjectIdOrHexString(id)) {
            return NextResponse.json({ error: "Invalid submission ID" }, { status: 400 });
        }
        const signer = verifyWalletSignature(body, "ai/verify-submission", id);
        await connectDB();
        const [user, submission] = await Promise.all([
            User.findOne({ walletAddress: { $regex: `^${signer}$`, $options: "i" } }).select("_id"),
            Submission.findById(id).select("bountyId mediaUrl"),
        ]);
        const bounty = (user && submission) ? await Bounty.findOne({
            _id: submission.bountyId, creator: user._id,
        }).select("description") : null;
        if (!bounty || !submission) {
            return NextResponse.json({ error: "Only the bounty creator can view this review." }, { status: 403 });
        }
        const review = await reviewStoredProof(id, bounty.description, submission.mediaUrl);
        return NextResponse.json({ review }, { headers: { "Cache-Control": "private, no-store" } });
    } catch (error) {
        if (error instanceof WalletSignatureError) {
            return NextResponse.json({ error: error.message }, { status: error.status });
        }
        if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
        return NextResponse.json({ error: "Could not load the proof review." }, { status: 503 });
    }
}
