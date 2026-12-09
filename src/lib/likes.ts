import { Types } from "mongoose";
import Like from "@/models/Like";

export type LikeTarget = "bounty" | "submission";

export async function addLikeCounts<T extends { _id: Types.ObjectId }>(targetType: LikeTarget, records: T[]) {
    if (!records.length) return [];
    const counts = await Like.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { targetType, active: true, targetId: { $in: records.map(({ _id }) => _id) } } },
        { $group: { _id: "$targetId", count: { $sum: 1 } } },
    ]);
    const totals = new Map(counts.map(({ _id, count }) => [_id.toString(), count]));
    return records.map((record) => ({ ...record, likeCount: totals.get(record._id.toString()) ?? 0 }));
}
