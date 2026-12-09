import type { PipelineStage } from "mongoose";
import type { BountyCategory } from "./bounty-categories";

export const NEARBY_KM = 25;
const EARTH_KM = 6371;
const DAY_MS = 86_400_000;
const radians = (degrees: number) => degrees * Math.PI / 180;

/** Favor a repeatedly visited category, with a maximum boost of one week of recency. */
export function forYouStages(interests: ReadonlyMap<BountyCategory, number>): PipelineStage[] {
    if (!interests.size) return [{ $sort: { createdAt: -1, _id: -1 } }];
    const branches = Array.from(interests, ([category, count]) => ({
        case: { $eq: [{ $ifNull: ["$category", "other"] }, category] },
        then: 7 * DAY_MS * count / (count + 2),
    }));
    return [
        { $set: { rank: { $add: [
            { $ifNull: [{ $toLong: "$createdAt" }, 0] },
            { $switch: { branches, default: 0 } },
        ] } } },
        { $sort: { rank: -1, createdAt: -1, _id: -1 } },
    ];
}

/** The cosine of the central angle decreases with distance and wraps across the date line. */
export function nearbyStages(lat: number, lng: number): PipelineStage[] {
    const latSpan = NEARBY_KM / EARTH_KM * 180 / Math.PI;
    const latitude = { $degreesToRadians: "$location.lat" };
    return [
        { $match: {
            "location.lat": { $type: "number", $gte: Math.max(-90, lat - latSpan), $lte: Math.min(90, lat + latSpan) },
            "location.lng": { $type: "number", $gte: -180, $lte: 180 },
        } },
        { $set: { rank: { $add: [
            { $multiply: [Math.sin(radians(lat)), { $sin: latitude }] },
            { $multiply: [Math.cos(radians(lat)), { $cos: latitude },
                { $cos: { $degreesToRadians: { $subtract: ["$location.lng", lng] } } }] },
        ] } } },
        { $match: { rank: { $gte: Math.cos(NEARBY_KM / EARTH_KM) } } },
        { $sort: { rank: -1, createdAt: -1, _id: -1 } },
    ];
}
