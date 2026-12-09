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
        refundTxHash: {
            type: String,
        },
    },
    { timestamps: true }
);

const Bounty = models.Bounty || model("Bounty", BountySchema);

export default Bounty;
