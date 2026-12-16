import {db} from "../models/index.ts";
import type {note_data} from "../types/index.ts";

export const save_note = async(data: note_data) => db.Note.create(data);

export const list_notes = async(user: string) => db.Note.find({user}).sort({updatedAt: -1});
export const find_note = async(user: string, id: string) => db.Note.findOne({_id: id, user});
export const change_note = async(user: string, id: string, data: {title?: string; content?: string}) => db.Note.findOneAndUpdate({_id: id, user},
    {$set: data},
    {returnDocument: "after",
    runValidators: true});
export const drop_note = async(user: string, id: string) => db.Note.findOneAndDelete({_id: id, user});
export const change_flags = async(user: string, id: string, flags: {important?: boolean}) => db.Note.findOneAndUpdate({_id: id, user},
    {$set: flags},
    {returnDocument: "after", runValidators: true, timestamps: false});
export const list_flags = async(user: string) => db.Note.find({user}, {important: 1});
export const change_color = async(user: string, id: string, color: string) => db.Note.findOneAndUpdate({_id: id, user},
    {$set: {color}},
    {returnDocument: "after", runValidators: true, timestamps: false});
export const list_colors = async(user: string) => db.Note.find({user}, {color: 1});
export const change_archived = async(user: string, id: string, archived: boolean) => db.Note.findOneAndUpdate({_id: id, user},
    {$set: {archived}},
    {returnDocument: "after", runValidators: true, timestamps: false});
export const list_archived = async(user: string) => db.Note.find({user}, {archived: 1});
export const change_labels = async(user: string, id: string, labels: string[]) => db.Note.findOneAndUpdate({_id: id, user},
    {$set: {labels}},
    {returnDocument: "after", runValidators: true, timestamps: false});
export const list_labels = async(user: string) => db.Note.find({user}, {labels: 1});
