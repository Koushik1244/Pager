import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const likeSchema = new Schema({
    _id: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["bounty", "submission"], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    bountyId: { type: Schema.Types.ObjectId, ref: "Bounty", required: true },
    active: { type: Boolean, required: true },
    lastTimestamp: { type: Number, required: true },
});
likeSchema.index({ targetType: 1, targetId: 1, active: 1 });
likeSchema.index({ userId: 1, active: 1 });

type LikeRecord = InferSchemaType<typeof likeSchema>;
const Like = (models.Like as Model<LikeRecord> | undefined) ?? model<LikeRecord>("Like", likeSchema);
export default Like;
