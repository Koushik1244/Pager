import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { verifyWalletSignature, WalletSignatureError } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import Bounty from "@/models/Bounty";
import Like from "@/models/Like";
import Submission from "@/models/Submission";
import User from "@/models/User";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json().catch(() => null);
        const { targetType, targetId } = body ?? {};
        if ((targetType !== "bounty" && targetType !== "submission") ||
            typeof targetId !== "string" || !/^[a-f\d]{24}$/i.test(targetId)) {
            return NextResponse.json({ error: "Invalid like target" }, { status: 400 });
        }
        const address = verifyWalletSignature(body, "bounty/like", `${targetType}:${targetId}`);
        await connectDB();
        const user = await User.findOne({ walletAddress: { $regex: `^${address}$`, $options: "i" } }).select("_id");
        if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
        const id = new Types.ObjectId(targetId);
        const target = targetType === "bounty" ? await Bounty.findById(id).select("_id")
            : await Submission.findById(id).select("bountyId");
        if (!target) return NextResponse.json({ error: "Like target not found" }, { status: 404 });

        // One atomic transition per signed interaction. A replay cannot toggle a second time.
        const key = `${user.id}:${targetType}:${id}`;
        const timestamp = body.timestamp;
        const isNewer = { $gt: [timestamp, { $ifNull: ["$lastTimestamp", 0] }] };
        await Like.updateOne({ _id: key }, [{ $set: {
            userId: user._id,
            targetType,
            targetId: id,
            bountyId: targetType === "bounty" ? id : target.bountyId,
            active: { $cond: [isNewer, { $not: [{ $ifNull: ["$active", false] }] }, "$active"] },
            lastTimestamp: { $max: [timestamp, { $ifNull: ["$lastTimestamp", 0] }] },
        } }], { upsert: true, updatePipeline: true });
        const [record, likeCount] = await Promise.all([
            Like.findById(key).select("active"),
            Like.countDocuments({ targetId: id, targetType, active: true }),
        ]);
        return NextResponse.json({ liked: record?.active ?? false, likeCount }, { headers: { "Cache-Control": "private, no-store" } });
    } catch (error) {
        if (error instanceof WalletSignatureError) {
            return NextResponse.json({ error: error.message }, { status: error.status });
        }
        console.error("Could not update like", error);
        return NextResponse.json({ error: "Could not update like" }, { status: 500 });
    }
}
