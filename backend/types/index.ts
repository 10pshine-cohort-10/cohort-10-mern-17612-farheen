import type {Request} from "express";
import type {HydratedDocument, InferSchemaType} from "mongoose";
import type {userSchema} from "../models/user.ts";
import type {noteSchema} from "../models/note.ts";

export type user_fields = InferSchemaType<typeof userSchema>;
export type note_fields = InferSchemaType<typeof noteSchema>;
export type user_doc = HydratedDocument<user_fields>;
export type note_doc = HydratedDocument<note_fields>;
export type user_data = Pick<user_fields, "name" | "email" | "password">;
export type note_data = {title: string; content: string; user: string};
export type import_note = note_data & {important: boolean; archived: boolean; color: string; labels: string[];
    title_italic: boolean; title_underline: boolean; createdAt: Date; updatedAt: Date};
export type public_user = {id: string; name: string; email: string};
export type note_view = {id: string; title: string; content: string; createdAt: Date; updatedAt: Date};
export type signup_body = {name?: unknown; email?: unknown; password?: unknown; confirmPassword?: unknown};
export type login_body = {email?: unknown; password?: unknown};
export type note_body = {title?: unknown; content?: unknown};
export type note_flags = {important?: boolean};
export type flags_view = {id: string; important: boolean};
export type color_view = {id: string; color: string};
export type archive_view = {id: string; archived: boolean};
export type labels_view = {id: string; labels: string[]};
export type title_style_view = {id: string; italic: boolean; underline: boolean};

export type auth_req<Body = unknown> = Request<Record<string, string>, unknown, Body | undefined> & {user: user_doc};