import { Schema, models, model, type PipelineStage, type Types } from "mongoose";
import { isBountyCategory, type BountyCategory } from "@/lib/bounty-categories";
import Bounty from "./Bounty";
import Submission from "./Submission";
import Like from "./Like";

const UserSchema = new Schema(
    {
        walletAddress: {
            type: String,
            required: true,
            unique: true,
        },
        username: {
            type: String,
            unique: true,
            sparse: true,
        },
        profilePic: {
            type: String,
            default: "",
        },
    },
    { timestamps: true }
);

const User = models.User || model("User", UserSchema);

/** Compute the private interest counters from saved interactions, including older proofs. */
export async function categoryInterests(userId: Types.ObjectId): Promise<Map<BountyCategory, number>> {
    const byCategory: PipelineStage[] = [
        { $group: { _id: "$bountyId", signals: { $sum: 1 } } },
        { $lookup: { from: Bounty.collection.name, localField: "_id", foreignField: "_id", as: "bounty" } },
        { $unwind: "$bounty" },
        { $group: { _id: { $ifNull: ["$bounty.category", "other"] }, count: { $sum: "$signals" } } },
    ];
    const result: { _id: unknown; count: number }[] = await Submission.aggregate([
        { $match: { hunter: userId } },
        { $project: { bountyId: 1 } },
        { $unionWith: {
            coll: Like.collection.name,
            pipeline: [{ $match: { userId, active: true } }, { $project: { bountyId: 1 } }],
        } },
        ...byCategory,
    ]);
    const counts = new Map<BountyCategory, number>();
    for (const { _id, count } of result) {
        const category = isBountyCategory(_id) ? _id : "other";
        counts.set(category, (counts.get(category) ?? 0) + count);
    }
    return counts;
}

export default User;
