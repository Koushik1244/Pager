import { Schema, models, model } from "mongoose";

const SubmissionSchema = new Schema(
    {
        bountyId: {
            type: Schema.Types.ObjectId,
            ref: "Bounty",
            required: true,
        },

        hunter: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        username: {
            type: String,
            required: true,
        },

        description: {
            type: String,
            default: "",
        },

        mediaUrl: {
            type: String,
            required: true,
        },

        aiReviewOptIn: { type: Boolean, select: false },
        aiReviewStatus: { type: String, enum: ["pending", "complete", "failed"], select: false },
        aiReviewStartedAt: { type: Date, select: false },
        aiMatchScore: { type: Number, min: 0, max: 100, select: false },
        aiReasoning: { type: String, maxlength: 360, select: false },
        fraudFlag: { type: Boolean, select: false },
        fraudReason: { type: String, select: false },

        status: {
            type: String,
            default: "pending", // pending | approved | rejected
            enum: ["pending", "approved", "rejected"],
        },

        hunterWallet: {
            type: String,
            required: true,
        },

        captureLat: {
            type: Number,
            required: true,
        },

        captureLng: {
            type: Number,
            required: true,
        },

        capturedAt: {
            type: Date,
            required: true,
        },

        approvedTxHash: {
            type: String,
        },
    },
    { timestamps: true }
);

const Submission =
    models.Submission || model("Submission", SubmissionSchema);

export default Submission;
