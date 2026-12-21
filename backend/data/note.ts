import {db} from "../models/index.ts";
import type {import_note, note_data} from "../types/index.ts";

export const save_note = async(data: note_data) => db.Note.create(data);

// imported notes keep the dates from the file
export const save_notes = async(list: import_note[]) => db.Note.insertMany(list as Parameters<typeof db.Note.insertMany>[0], {timestamps: false});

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
export const change_title_style = async(user: string, id: string, style: {title_italic?: boolean; title_underline?: boolean}) => db.Note.findOneAndUpdate({_id: id, user},
    {$set: style},
    {returnDocument: "after", runValidators: true, timestamps: false});
export const list_title_styles = async(user: string) => db.Note.find({user}, {title_italic: 1, title_underline: 1});
