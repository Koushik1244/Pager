import type { Types } from "mongoose";
import { getComputedBountyStatus } from "./bountyRules";
import { addLikeCounts } from "./likes";

export type ListedBounty = { _id: Types.ObjectId; status?: string; deadline?: Date };

export async function formatBounties(records: ListedBounty[]) {
    const bounties = await addLikeCounts("bounty", records);
    return bounties.map((bounty) => ({ ...bounty, status: getComputedBountyStatus(bounty) }));
}
