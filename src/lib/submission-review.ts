import Submission from "@/models/Submission";
import { assessProof, proofImageUrl, visionConfigured, type ProofAssessment } from "./proof-vision";

const leaseMs = 60_000;
const privateFields = "+aiReviewStatus +aiReviewStartedAt +aiMatchScore +aiReasoning +fraudFlag +fraudReason";

export type ProofReview =
    | { status: "complete"; assessment: ProofAssessment }
    | { status: "pending" | "unavailable" | "unsupported" | "failed" };

/** Claim a single attempt, recover interrupted workers, and protect newer results from stale writes. */
export async function reviewStoredProof(id: string, description: string, mediaUrl: string): Promise<ProofReview> {
    const canRun = visionConfigured() && Boolean(proofImageUrl(mediaUrl));
    const started = new Date();
    if (canRun) {
        const claim = await Submission.updateOne({
            _id: id,
            aiReviewStatus: { $ne: "complete" },
            $or: [
                { aiReviewStartedAt: { $exists: false } },
                { aiReviewStartedAt: { $lte: new Date(started.getTime() - leaseMs) } },
            ],
        }, { $set: { aiReviewStatus: "pending", aiReviewStartedAt: started } });
        if (claim.modifiedCount) {
            const assessment = await assessProof(description, mediaUrl);
            const status = assessment ? "complete" : "failed";
            const saved = await Submission.updateOne(
                { _id: id, aiReviewStatus: "pending", aiReviewStartedAt: started },
                { $set: { aiReviewStatus: status, ...assessment } },
            );
            if (saved.modifiedCount) return assessment ? { status: "complete", assessment } : { status: "failed" };
        }
    }

    const row = await Submission.findById(id).select(privateFields);
    if (row?.aiReviewStatus === "complete") {
        return { status: "complete", assessment: {
            aiMatchScore: row.aiMatchScore, aiReasoning: row.aiReasoning,
            fraudFlag: row.fraudFlag, fraudReason: row.fraudReason,
        } };
    }
    if (!visionConfigured()) return { status: "unavailable" };
    if (!canRun) return { status: "unsupported" };
    return { status: row?.aiReviewStatus === "pending" ? "pending" : "failed" };
}
