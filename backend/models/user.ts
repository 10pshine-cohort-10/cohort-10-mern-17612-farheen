import mongoose, {Schema, model} from "mongoose";
import type {InferSchemaType, Model} from "mongoose";

export const userSchema = new Schema({
    name: {type: String, required: true, trim: true},
    email: {type: String, required: true, unique: true, lowercase: true, trim: true},
    password: {type: String, required: true, select: false},
    // token version: every token carries it, logout bumps it so older tokens stop working
    ver: {type: Number, default: 0},
    // labels made on the Labels page; they stay even when no note uses them yet
    labels: {type: [String], default: []},
}, {timestamps: true});

type user_schema_type = InferSchemaType<typeof userSchema>;

// reuse the cached model on hot reload, but type it with the schema
export const User: Model<user_schema_type> = (mongoose.models.User as Model<user_schema_type> | undefined) ?? model<user_schema_type>("User", userSchema);