import {db} from "../models/index.ts";
import type {note_data} from "../types/index.ts";

export const save_note = async(data: note_data) => db.Note.create(data);

export const list_notes = async(user: string) => db.Note.find({user}).sort({updatedAt: -1});
export const find_note = async(user: string, id: string) => db.Note.findOne({_id: id, user});
