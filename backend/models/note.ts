import mongoose, {Schema, model} from "mongoose";
import type {InferSchemaType} from "mongoose";

export const noteSchema = new Schema({
    title: {type: String, default: "", trim: true, maxlength: 200},
    content: {type: String, default: "", maxlength: 20000},
    user: {type: Schema.Types.ObjectId, ref: "User", required: true},
}, {timestamps: true});

noteSchema.index({user: 1, updatedAt: -1});

export const Note = mongoose.models.Note || model<InferSchemaType<typeof noteSchema>>("Note", noteSchema);
