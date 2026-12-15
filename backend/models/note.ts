import mongoose, {Schema, model} from "mongoose";
import type {InferSchemaType, Model} from "mongoose";

// count code points, not UTF-16 units, so the schema matches note_problem in services/notes.js
const within = (max: number) => (v: string) => [...(v ?? "")].length <= max;

export const noteSchema = new Schema({
    title: {
        type: String,
        default: "",
        trim: true,
        validate: {validator: within(200), message: "Title is too long (200 characters max)"},
    },
    content: {
        type: String,
        default: "",
        validate: {validator: within(20000), message: "Note is too long (20000 characters max)"},
    },
    user: {type: Schema.Types.ObjectId, ref: "User", required: true},
    important: {type: Boolean, default: false},
    pinned: {type: Boolean, default: false},
}, {timestamps: true});

noteSchema.index({user: 1, updatedAt: -1});

type note_schema_type = InferSchemaType<typeof noteSchema>;

export const Note: Model<note_schema_type> = (mongoose.models.Note as Model<note_schema_type> | undefined) ?? model<note_schema_type>("Note", noteSchema);