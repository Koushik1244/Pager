import { Schema, models, model } from "mongoose";
import { BOUNTY_CATEGORIES } from "@/lib/bounty-categories";

const BountySchema = new Schema(
    {
        creator: {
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
            required: true,
        },

        category: {
            type: String,
            enum: BOUNTY_CATEGORIES,
            default: "other",
        },

        reward: {
            type: Number,
            required: true,
        },

        deadline: {
            type: Date,
            required: true,
        },

        location: {
            lat: Number,
            lng: Number,
            address: String,
        },

        mediaUrl: {
            type: String,
            default: "",
        },

        status: {
            type: String,
            default: "open", // open | completed
            enum: ["open", "completed", "expired", "refunded"],
        },
        onChainId: {
            type: Number,
            default: null,
        },
        escrowVersion: { type: Number, enum: [1, 2], default: 1 },
        escrowAddress: String,
        maxWinners: { type: Number, min: 1, max: 5, default: 1 },
        paidProofIds: { type: [String], default: undefined },
        createTxHash: String,
        refundTxHash: {
            type: String,
        },
    },
    { timestamps: true }
);

BountySchema.index({ escrowAddress: 1, onChainId: 1 }, {
    unique: true, partialFilterExpression: { escrowVersion: 2 },
});
BountySchema.index({ createTxHash: 1 }, { unique: true, sparse: true });

const Bounty = models.Bounty || model("Bounty", BountySchema);

export default Bounty;
