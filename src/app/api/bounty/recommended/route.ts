import { NextRequest, NextResponse } from "next/server";
import { verifyWalletSignature, WalletSignatureError } from "@/lib/auth";
import { formatBounties, type ListedBounty } from "@/lib/bounty-feed";
import { connectDB } from "@/lib/mongodb";
import { forYouStages, nearbyStages } from "@/lib/recommendations";
import Bounty from "@/models/Bounty";
import User, { categoryInterests } from "@/models/User";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json().catch(() => null);
        let stages;
        if (body?.mode === "nearby") {
            const { lat, lng } = body;
            if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180) {
                return NextResponse.json({ error: "A valid location is required" }, { status: 400 });
            }
            stages = nearbyStages(lat, lng);
        } else if (body?.mode === "for-you") {
            const address = verifyWalletSignature(body, "bounty/recommended", "for-you");
            await connectDB();
            const user = await User.findOne({ walletAddress: { $regex: `^${address}$`, $options: "i" } }).select("_id");
            if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
            stages = forYouStages(await categoryInterests(user._id));
        } else {
            return NextResponse.json({ error: "Unknown feed" }, { status: 400 });
        }
        await connectDB();
        const rows: ListedBounty[] = await Bounty.aggregate([...stages, { $limit: 50 }, { $unset: "rank" }]);
        return NextResponse.json({ success: true, bounties: await formatBounties(rows) }, {
            headers: { "Cache-Control": "private, no-store" },
        });
    } catch (error) {
        if (error instanceof WalletSignatureError) {
            return NextResponse.json({ error: error.message }, { status: error.status });
        }
        console.error("Could not load recommendations", error);
        return NextResponse.json({ error: "Could not load recommendations" }, { status: 500 });
    }
}
